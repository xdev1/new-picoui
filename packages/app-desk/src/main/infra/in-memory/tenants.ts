import type { GroupsPort, MembersPort, TenantsPort } from '../../ports.js';
import type { Member } from '../../tenants.js';
import type { Store } from './store.js';
import { adminOf, installFixedApps, isAdmin, isMember, later, mayUseApp, nameOf, newId, signedIn } from './store.js';

export { groupsOf, membersOf, tenantsOf };

/** The most rows of a page, as the database's functions give. */
const MAX_PAGE_SIZE = 500;

/** The order of two values, the missing ones last. */
function compare(first: string | number | null, second: string | number | null): number {
  if (first === null || second === null) {
    return Number(first === null) - Number(second === null);
  }

  return typeof first === 'number' && typeof second === 'number'
    ? first - second
    : String(first).localeCompare(String(second));
}

/** A page of sorted rows: `by` the asked order, `otherwise` the order among equals. */
function pageOf<Row>(
  rows: readonly Row[],
  asked: { descending?: boolean; skip?: number; take?: number },
  by: (row: Row) => string | number | null,
  otherwise: (row: Row) => string,
): { rows: Row[]; total: number } {
  const { descending = false, skip = 0, take = 25 } = asked;

  const sorted = rows.toSorted((first, second) => {
    const order = compare(by(first), by(second));

    // A missing value is last in both directions.
    const directed = descending && by(first) !== null && by(second) !== null ? -order : order;

    return directed || otherwise(first).localeCompare(otherwise(second));
  });

  const start = Math.max(skip, 0);

  return { rows: sorted.slice(start, start + Math.min(Math.max(take, 1), MAX_PAGE_SIZE)), total: sorted.length };
}

function has(text: string, part: string): boolean {
  return text.toLowerCase().includes(part.trim().toLowerCase());
}

/** The tenants and their installed apps, with the rules of the database's functions. */
function tenantsOf(store: Store): TenantsPort {
  const tenantOf = (tenantId: string) => {
    const tenant = store.tenants.find(({ id }) => id === tenantId);

    if (!tenant) {
      throw new Error('There is no such workspace.');
    }

    return tenant;
  };

  /** An app with every app it needs, also what those need. */
  const withNeeded = (appId: string, found = new Set<string>()): Set<string> => {
    if (!found.has(appId)) {
      found.add(appId);

      for (const needed of store.apps.find(({ id }) => id === appId)?.dependencies ?? []) {
        withNeeded(needed, found);
      }
    }

    return found;
  };

  const refuseFixed = () => {
    if (store.instance.apps === 'bundle') {
      throw new Error('The apps of this instance are fixed.');
    }
  };

  return {
    list: (userId) =>
      later(() =>
        store.memberships
          .filter((membership) => membership.user_id === userId && !membership.removed_at)
          .map(({ tenant_id, role }) => {
            const { created_at: _, ...tenant } = tenantOf(tenant_id);

            return { ...tenant, role };
          })
          .sort((first, second) => first.name.localeCompare(second.name))
      ),

    isOperator: () => later(() => store.operators.has(signedIn(store))),

    instance: () => later(() => ({ ...store.instance })),

    create: (tenant) =>
      later(() => {
        const userId = signedIn(store);

        const { workspaces, selfService } = store.instance;

        if (workspaces === 'one' && store.tenants.length > 0) {
          throw new Error('This instance has one workspace.');
        }

        if (!(store.operators.has(userId) || (workspaces === 'many' && selfService))) {
          throw new Error('Only operators create workspaces here.');
        }

        if (store.tenants.some(({ slug }) => slug === tenant.slug)) {
          throw new Error(`A workspace "${tenant.slug}" exists already.`);
        }

        const id = newId();
        const now = new Date().toISOString();

        store.tenants.push({ ...tenant, id, navigation: [], created_at: now });

        store.memberships.push({
          tenant_id: id,
          user_id: userId,
          role: 'admin',
          removed_at: null,
          added_at: now,
          added_by: null,
        });
        installFixedApps(store);
      }),

    leave: (tenantId) =>
      later(() => {
        const userId = signedIn(store);

        if (!isMember(store, tenantId)) {
          throw new Error('You are no member of this workspace.');
        }

        const others = store.memberships.some(
          (membership) =>
            membership.tenant_id === tenantId
            && membership.role === 'admin'
            && !membership.removed_at
            && membership.user_id !== userId,
        );

        if (isAdmin(store, tenantId) && !others) {
          throw new Error('You are its only administrator. Make somebody else one first.');
        }

        const membership = store.memberships.find(
          (candidate) => candidate.tenant_id === tenantId && candidate.user_id === userId,
        )!;

        membership.removed_at = new Date().toISOString();
        membership.role = 'member';
        leaveGroups(store, tenantId, [userId]);
      }),

    counts: (tenantId) =>
      later(() => {
        const memberships = store.memberships.filter(({ tenant_id }) => tenant_id === tenantId);
        const current = memberships.filter(({ removed_at }) => !removed_at);

        return {
          members: current.length,
          administrators: current.filter(({ role }) => role === 'admin').length,
          former: memberships.length - current.length,
          groups: store.groups.filter(({ tenant_id }) => tenant_id === tenantId).length,
        };
      }),

    facts: (tenantId) => later(() => ({ created_at: tenantOf(tenantId).created_at })),

    update: (tenantId, changes) =>
      later(() => {
        adminOf(store, tenantId, 'Only administrators change a workspace.');
        Object.assign(tenantOf(tenantId), changes);
      }),

    apps: (tenantId) =>
      later(() =>
        store.tenantApps
          .filter(({ tenant_id, app_id }) => tenant_id === tenantId && mayUseApp(store, tenantId, app_id))
          .flatMap(({ app_id }) => store.apps.find(({ id }) => id === app_id) ?? [])
          .map(({ dependencies: _, ...app }) => app)
          .sort((first, second) => first.name.localeCompare(second.name))
      ),

    install: (tenantId, appId) =>
      later(() => {
        adminOf(store, tenantId, 'Only administrators install apps.');
        refuseFixed();

        const installed = [...withNeeded(appId)].filter(
          (id) => !store.tenantApps.some((app) => app.tenant_id === tenantId && app.app_id === id),
        );

        store.tenantApps.push(
          ...installed.map((app_id) => ({ tenant_id: tenantId, app_id, restricted: false, groups: [] })),
        );

        return installed;
      }),

    uninstall: (tenantId, appId) =>
      later(() => {
        adminOf(store, tenantId, 'Only administrators uninstall apps.');
        refuseFixed();

        const dependents = store.tenantApps
          .filter(({ tenant_id }) => tenant_id === tenantId)
          .flatMap(({ app_id }) => store.apps.find(({ id }) => id === app_id) ?? [])
          .filter(({ dependencies }) => dependencies.includes(appId))
          .map(({ name }) => name)
          .sort();

        if (dependents.length > 0) {
          throw new Error(`It is still needed by: ${dependents.join(', ')}.`);
        }

        store.tenantApps = store.tenantApps.filter((app) => !(app.tenant_id === tenantId && app.app_id === appId));
        store.events = store.events.filter((event) => !(event.tenantId === tenantId && event.app === appId));

        for (const name of store.files.keys()) {
          if (name.startsWith(`${tenantId}/${appId}/`)) {
            store.files.delete(name);
          }
        }
      }),

    appAccess: (tenantId) =>
      later(() =>
        new Map(
          store.tenantApps
            .filter(({ tenant_id, app_id }) => tenant_id === tenantId && mayUseApp(store, tenantId, app_id))
            .map(({ app_id, restricted, groups }) => [
              app_id,
              {
                restricted,
                groups: store.groups.filter(({ id }) => groups.includes(id)).map(({ id, name }) => ({ id, name })),
              },
            ]),
        )
      ),

    setAppAccess: (tenantId, appId, restricted, groupIds) =>
      later(() => {
        adminOf(store, tenantId, 'Only administrators say who an app is for.');

        const installed = store.tenantApps.find((app) => app.tenant_id === tenantId && app.app_id === appId);

        if (!installed) {
          throw new Error('The app is not installed.');
        }

        installed.restricted = restricted;
        installed.groups = restricted ? [...new Set(groupIds)] : [];
      }),
  };
}

/** A former member is in no group. */
function leaveGroups(store: Store, tenantId: string, userIds: readonly string[]) {
  const groups = new Set(store.groups.filter(({ tenant_id }) => tenant_id === tenantId).map(({ id }) => id));

  store.groupMembers = store.groupMembers.filter(
    ({ group_id, user_id }) => !(groups.has(group_id) && userIds.includes(user_id)),
  );
}

/** A tenant's members, searched, sorted and paged as the database's `find_members()` does. */
function membersOf(store: Store): MembersPort {
  const roleOrder = ['admin', 'member', 'former'];

  return {
    find: (tenantId, asked = {}) =>
      later(() => {
        if (!isMember(store, tenantId)) {
          return { rows: [], total: 0 };
        }

        const { query = '', name = '', status = '', inGroup, outsideGroup, sort = 'name' } = asked;
        const admin = isAdmin(store, tenantId);
        const groups = store.groups.filter(({ tenant_id }) => tenant_id === tenantId);
        const groupsOfUser = (userId: string) =>
          store.groupMembers.filter(({ user_id }) => user_id === userId).map(({ group_id }) => group_id);

        const found = store.memberships
          .filter(({ tenant_id }) => tenant_id === tenantId)
          .flatMap((membership) => {
            const account = store.accounts.find(({ id }) => id === membership.user_id);
            const removed = membership.removed_at !== null;
            const memberStatus = removed ? 'former' : membership.role;

            if (!account) {
              return [];
            }

            const inGroups = groupsOfUser(account.id);

            const fits = (has(account.name, query) || has(account.email, query))
              && has(account.name, name)
              && (!inGroup || inGroups.includes(inGroup))
              && (!outsideGroup || (!removed && !inGroups.includes(outsideGroup)))
              && (status === '' || status === memberStatus || (status === 'current' && !removed));

            const member: Member = {
              user_id: account.id,
              name: account.name,
              picture: account.picture,
              email: account.email,
              role: membership.role,
              removed,
              groups: groups.filter(({ id }) => inGroups.includes(id)).map((group) => group.name).sort(),
              // Only for the tenant's administrators.
              added_at: admin ? membership.added_at : null,
              added_by: admin ? nameOf(store, membership.added_by) : null,
              last_seen: admin ? account.lastSeen : null,
            };

            return fits ? [member] : [];
          });

        const shown = (member: Member) => (member.name || member.email).toLowerCase();

        const orders: Record<typeof sort, (member: Member) => string | number | null> = {
          name: shown,
          email: (member) => member.email,
          role: (member) => roleOrder.indexOf(member.removed ? 'former' : member.role),
          added: (member) => member.added_at,
          seen: (member) => member.last_seen,
        };

        return pageOf(found, asked, orders[sort], shown);
      }),

    add: (tenantId, email) =>
      later(() => {
        const userId = adminOf(store, tenantId, 'Only administrators add members.');
        const account = store.accounts.find((candidate) =>
          candidate.email.toLowerCase() === email.trim().toLowerCase()
        );

        if (!account) {
          throw new Error('Nobody has an account with this email address.');
        }

        const now = new Date().toISOString();
        const membership = store.memberships.find(
          (candidate) => candidate.tenant_id === tenantId && candidate.user_id === account.id,
        );

        if (!membership) {
          store.memberships.push({
            tenant_id: tenantId,
            user_id: account.id,
            role: 'member',
            removed_at: null,
            added_at: now,
            added_by: userId,
          });
        } else if (membership.removed_at) {
          Object.assign(membership, { removed_at: null, added_at: now, added_by: userId });
        }
      }),

    save: (tenantId, memberId, role, groupIds) =>
      later(() => {
        const userId = adminOf(store, tenantId, 'Only administrators change a member.');

        // A tenant keeps an administrator: nobody changes their own role.
        if (memberId === userId && role !== 'admin') {
          throw new Error('You cannot change your own role.');
        }

        const membership = store.memberships.find(
          (candidate) => candidate.tenant_id === tenantId && candidate.user_id === memberId && !candidate.removed_at,
        );

        if (!membership) {
          throw new Error('They are no member of this workspace.');
        }

        membership.role = role;
        leaveGroups(store, tenantId, [memberId]);
        store.groupMembers.push(...[...new Set(groupIds)].map((group_id) => ({ group_id, user_id: memberId })));
      }),

    remove: (tenantId, userIds) =>
      later(() => {
        const userId = adminOf(store, tenantId, 'Only administrators remove members.');
        const now = new Date().toISOString();

        for (const membership of store.memberships) {
          // Not their own membership: a tenant keeps an administrator.
          if (
            membership.tenant_id === tenantId && userIds.includes(membership.user_id) && membership.user_id !== userId
          ) {
            membership.removed_at ??= now;
            membership.role = 'member';
          }
        }

        leaveGroups(store, tenantId, userIds.filter((id) => id !== userId));
      }),

    setRoles: (tenantId, userIds, role) =>
      later(() => {
        const userId = adminOf(store, tenantId, 'Only administrators change a member.');

        for (const membership of store.memberships) {
          if (
            membership.tenant_id === tenantId
            && userIds.includes(membership.user_id)
            && membership.user_id !== userId
            && !membership.removed_at
          ) {
            membership.role = role;
          }
        }
      }),
  };
}

/** A tenant's groups, searched, sorted and paged as the database's `find_groups()` does. */
function groupsOf(store: Store): GroupsPort {
  const groupOf = (groupId: string) => {
    const group = store.groups.find(({ id }) => id === groupId);

    if (!group) {
      throw new Error('There is no such group.');
    }

    adminOf(store, group.tenant_id, 'Only administrators change the groups.');

    return group;
  };

  const refuseTaken = (tenantId: string, name: string, except?: string) => {
    if (store.groups.some((group) => group.tenant_id === tenantId && group.name === name && group.id !== except)) {
      throw new Error(`A group "${name}" exists already.`);
    }
  };

  return {
    find: (tenantId, asked = {}) =>
      later(() => {
        if (!isMember(store, tenantId)) {
          return { rows: [], total: 0 };
        }

        const found = store.groups
          .filter((group) => group.tenant_id === tenantId && has(group.name, asked.query ?? ''))
          .map(({ id, name }) => {
            const members = store.groupMembers
              .filter(({ group_id }) => group_id === id)
              .flatMap(({ user_id }) => nameOf(store, user_id) ?? [])
              .sort();

            return { id, name, size: members.length, firstMembers: members.slice(0, 5) };
          });

        const byName = (group: { name: string }) => group.name.toLowerCase();

        return pageOf(found, asked, asked.sort === 'size' ? (group) => group.size : byName, byName);
      }),

    ofUser: (tenantId, userId) =>
      later(() =>
        store.groups
          .filter(
            (group) =>
              group.tenant_id === tenantId
              && store.groupMembers.some(({ group_id, user_id }) => group_id === group.id && user_id === userId),
          )
          .map(({ id, name }) => ({ id, name }))
          .sort((first, second) => first.name.localeCompare(second.name))
      ),

    create: (tenantId, name) =>
      later(() => {
        adminOf(store, tenantId, 'Only administrators change the groups.');
        refuseTaken(tenantId, name.trim());
        store.groups.push({ id: newId(), tenant_id: tenantId, name: name.trim() });
      }),

    rename: (groupId, name) =>
      later(() => {
        const group = groupOf(groupId);

        refuseTaken(group.tenant_id, name.trim(), groupId);
        group.name = name.trim();
      }),

    delete: (groupId) =>
      later(() => {
        groupOf(groupId);
        store.groups = store.groups.filter(({ id }) => id !== groupId);
        store.groupMembers = store.groupMembers.filter(({ group_id }) => group_id !== groupId);

        // An app that was only for it stays restricted.
        for (const app of store.tenantApps) {
          app.groups = app.groups.filter((id) => id !== groupId);
        }
      }),

    addMembers: (tenantId, groupId, userIds) =>
      later(() => {
        groupOf(groupId);

        for (const user_id of userIds) {
          const there = store.groupMembers.some((member) => member.group_id === groupId && member.user_id === user_id);

          if (!there && isMember(store, tenantId, user_id)) {
            store.groupMembers.push({ group_id: groupId, user_id });
          }
        }
      }),

    removeMembers: (groupId, userIds) =>
      later(() => {
        groupOf(groupId);

        store.groupMembers = store.groupMembers.filter(
          ({ group_id, user_id }) => !(group_id === groupId && userIds.includes(user_id)),
        );
      }),
  };
}
