import { randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type {
  AdministeredUser,
  AdministrationFailure,
  AppAccess,
  GroupChanges,
  UserChanges,
  UserGroup,
} from 'configuration/administration/api';
import { ADMINISTRATORS, MIN_PASSWORD_LENGTH } from 'configuration/administration/api';

import { hashPassword } from './passwords.js';

export { DirectoryError, UserDirectory };

// They are open to whom they are: the settings to everybody, the administration to its group.
const fixedApps: readonly string[] = ['administration', 'settings'];

const MAX_NAME_LENGTH = 200;
const MAX_EMAIL_LENGTH = 254;
const MAX_DESCRIPTION_LENGTH = 500;
const MAX_PASSWORD_LENGTH = 1000;
const MAX_PERMISSION_LENGTH = 200;

type UserRow = {
  readonly id: string;
  readonly login: string;
  readonly name: string;
  readonly email: string;
  readonly isLocked: number;
  readonly lastSignInAt: number | null;
};

/** A change that was not made, and why. */
class DirectoryError extends Error {
  readonly failure: AdministrationFailure;

  constructor(failure: AdministrationFailure) {
    super(failure);
    this.failure = failure;
  }
}

/**
 * The users and the groups, for the administration. A change is made as a whole or not at all, and none that would
 * leave nobody who may open the administration.
 */
class UserDirectory {
  readonly #database: DatabaseSync;

  constructor(database: DatabaseSync) {
    this.#database = database;
  }

  listUsers(): readonly AdministeredUser[] {
    const rows = this.#database.prepare(`
      SELECT id, login, name, email, is_locked AS isLocked, last_sign_in_at AS lastSignInAt FROM user
      ORDER BY name COLLATE NOCASE, login
    `).all() as unknown as readonly UserRow[];

    const members = this.#listMembers();

    return rows.map(({ id, login, name, email, isLocked, lastSignInAt }) => ({
      id,
      login,
      name,
      email,
      groups: members.filter(({ userId }) => userId === id).map(({ groupId }) => groupId),
      lastSignIn: lastSignInAt === null ? null : new Date(lastSignInAt).toISOString(),
      isLocked: isLocked === 1,
    }));
  }

  listGroups(): readonly UserGroup[] {
    const rows = this.#database.prepare(`
      SELECT id, name, description FROM user_group ORDER BY id <> ?, name COLLATE NOCASE
    `).all(ADMINISTRATORS) as unknown as readonly Pick<UserGroup, 'id' | 'name' | 'description'>[];

    const members = this.#listMembers();

    const permissions = this.#database.prepare(`
      SELECT group_id AS groupId, permission FROM group_permission ORDER BY permission
    `).all() as unknown as readonly { readonly groupId: string; readonly permission: string }[];

    return rows.map(({ id, name, description }) => ({
      id,
      name,
      description,
      isBuiltIn: id === ADMINISTRATORS,
      members: members.filter(({ groupId }) => groupId === id).map(({ userId }) => userId),
      permissions: permissions.filter(({ groupId }) => groupId === id).map(({ permission }) => permission),
    }));
  }

  hasUser(id: string): boolean {
    return this.#database.prepare('SELECT 1 FROM user WHERE id = ?').get(id) !== undefined;
  }

  hasGroup(id: string): boolean {
    return this.#database.prepare('SELECT 1 FROM user_group WHERE id = ?').get(id) !== undefined;
  }

  /** The id of the new user. */
  async createUser({ login, name, email = '', password, groups = [] }: UserChanges): Promise<string> {
    if (login === undefined || name === undefined || password === undefined) {
      throw new DirectoryError('invalid');
    }

    const id = randomUUID();
    const hash = await hashOf(password);

    this.#change(() => {
      this.#checkLogin(login, id);
      this.#database.prepare('INSERT INTO user (id, login, name, email, password) VALUES (?, ?, ?, ?, ?)')
        .run(id, login, nameOf(name), emailOf(email), hash);
      this.#setGroups(id, groups);
    });

    return id;
  }

  /** Only the given keys change. With a new password, or locked, the user is signed out everywhere. */
  async updateUser(id: string, { login, name, email, password, groups, isLocked }: UserChanges): Promise<void> {
    const hash = password === undefined ? undefined : await hashOf(password);

    this.#change(() => {
      if (login !== undefined) {
        this.#checkLogin(login, id);
        this.#database.prepare('UPDATE user SET login = ? WHERE id = ?').run(login, id);
      }

      if (name !== undefined) {
        this.#database.prepare('UPDATE user SET name = ? WHERE id = ?').run(nameOf(name), id);
      }

      if (email !== undefined) {
        this.#database.prepare('UPDATE user SET email = ? WHERE id = ?').run(emailOf(email), id);
      }

      if (hash !== undefined) {
        this.#database.prepare('UPDATE user SET password = ? WHERE id = ?').run(hash, id);
      }

      if (isLocked !== undefined) {
        this.#database.prepare('UPDATE user SET is_locked = ? WHERE id = ?').run(isLocked ? 1 : 0, id);
      }

      if (hash !== undefined || isLocked === true) {
        this.#database.prepare('DELETE FROM session WHERE user_id = ?').run(id);
      }

      if (groups !== undefined) {
        this.#setGroups(id, groups);
      }
    });
  }

  /** With the settings and the sessions. `removeData` runs before it is final: when it throws, the user stays. */
  deleteUser(id: string, removeData: () => void): void {
    this.#change(() => {
      this.#database.prepare('DELETE FROM user WHERE id = ?').run(id);
      this.#checkAdministrators();
      removeData();
    });
  }

  /** The id of the new group. */
  createGroup({ name, description = '', members = [], permissions = [] }: GroupChanges): string {
    if (name === undefined) {
      throw new DirectoryError('invalid');
    }

    const id = randomUUID();

    this.#change(() => {
      this.#checkGroupName(name, id);
      this.#database.prepare('INSERT INTO user_group (id, name, description) VALUES (?, ?, ?)')
        .run(id, nameOf(name), descriptionOf(description));
      this.#setMembers(id, members);
      this.#setPermissions(id, permissions);
    });

    return id;
  }

  /** Only the given keys change; of a built-in group only the members and the permissions can. */
  updateGroup(id: string, { name, description, members, permissions }: GroupChanges): void {
    if (id === ADMINISTRATORS && (name !== undefined || description !== undefined)) {
      throw new DirectoryError('built-in');
    }

    this.#change(() => {
      if (name !== undefined) {
        this.#checkGroupName(name, id);
        this.#database.prepare('UPDATE user_group SET name = ? WHERE id = ?').run(nameOf(name), id);
      }

      if (description !== undefined) {
        this.#database.prepare('UPDATE user_group SET description = ? WHERE id = ?')
          .run(descriptionOf(description), id);
      }

      if (members !== undefined) {
        this.#setMembers(id, members);
      }

      if (permissions !== undefined) {
        this.#setPermissions(id, permissions);
      }
    });
  }

  deleteGroup(id: string): void {
    if (id === ADMINISTRATORS) {
      throw new DirectoryError('built-in');
    }

    this.#change(() => {
      // Without its last group an app would be open to everybody.
      const app = this.#database.prepare(`
        SELECT app_id FROM app_group GROUP BY app_id HAVING count(*) = 1 AND max(group_id) = ?
      `).get(id);

      if (app !== undefined) {
        throw new DirectoryError('only-group-of-app');
      }

      this.#database.prepare('DELETE FROM user_group WHERE id = ?').run(id);
    });
  }

  listAppAccess(): AppAccess {
    const rows = this.#database.prepare('SELECT app_id AS appId, group_id AS groupId FROM app_group')
      .all() as unknown as readonly { readonly appId: string; readonly groupId: string }[];

    const groups = Map.groupBy(rows, ({ appId }) => appId);

    return Object.fromEntries([...groups].map(([appId, each]) => [appId, each.map(({ groupId }) => groupId)]));
  }

  /** Only these groups may open the app from now on; none: everybody. */
  setAppGroups(appId: string, groups: readonly string[]): void {
    if (fixedApps.includes(appId)) {
      throw new DirectoryError('invalid');
    }

    this.#change(() => {
      // Never left out: the app might end up open to everybody.
      if (!groups.every((groupId) => this.hasGroup(groupId))) {
        throw new DirectoryError('unknown-group');
      }

      const add = this.#database.prepare('INSERT OR IGNORE INTO app_group (app_id, group_id) VALUES (?, ?)');

      this.#database.prepare('DELETE FROM app_group WHERE app_id = ?').run(appId);
      groups.forEach((groupId) => add.run(appId, groupId));
    });
  }

  #change(action: () => void): void {
    this.#database.exec('BEGIN IMMEDIATE');

    try {
      action();
      this.#checkAdministrators();
      this.#database.exec('COMMIT');
    } catch (error) {
      this.#database.exec('ROLLBACK');
      throw error;
    }
  }

  #checkAdministrators(): void {
    const administrator = this.#database.prepare(`
      SELECT 1 FROM group_member JOIN user ON user.id = group_member.user_id
      WHERE group_member.group_id = ? AND user.is_locked = 0
    `).get(ADMINISTRATORS);

    if (administrator === undefined) {
      throw new DirectoryError('last-administrator');
    }
  }

  #checkLogin(login: string, id: string): void {
    // Without spaces: they are not seen.
    if (!/^\S{1,100}$/u.test(login)) {
      throw new DirectoryError('invalid');
    }

    if (this.#database.prepare('SELECT 1 FROM user WHERE login = ? AND id <> ?').get(login, id) !== undefined) {
      throw new DirectoryError('login-taken');
    }
  }

  #checkGroupName(name: string, id: string): void {
    const other = this.#database.prepare('SELECT 1 FROM user_group WHERE name = ? AND id <> ?').get(nameOf(name), id);

    if (other !== undefined) {
      throw new DirectoryError('name-taken');
    }
  }

  // An id of no group is left out: it may have been deleted meanwhile.
  #setGroups(userId: string, groups: readonly string[]): void {
    const add = this.#database.prepare(`
      INSERT OR IGNORE INTO group_member (group_id, user_id) SELECT id, ? FROM user_group WHERE id = ?
    `);

    this.#database.prepare('DELETE FROM group_member WHERE user_id = ?').run(userId);
    groups.forEach((groupId) => add.run(userId, groupId));
  }

  // The same for an id of no user.
  #setMembers(groupId: string, members: readonly string[]): void {
    const add = this.#database.prepare(`
      INSERT OR IGNORE INTO group_member (group_id, user_id) SELECT ?, id FROM user WHERE id = ?
    `);

    this.#database.prepare('DELETE FROM group_member WHERE group_id = ?').run(groupId);
    members.forEach((userId) => add.run(groupId, userId));
  }

  // Only their form is checked: which ones an app has, its manifest says, which the server does not know.
  #setPermissions(groupId: string, permissions: readonly string[]): void {
    if (!permissions.every(isPermission)) {
      throw new DirectoryError('invalid');
    }

    const add = this.#database.prepare('INSERT OR IGNORE INTO group_permission (group_id, permission) VALUES (?, ?)');

    this.#database.prepare('DELETE FROM group_permission WHERE group_id = ?').run(groupId);
    permissions.forEach((permission) => add.run(groupId, permission));
  }

  #listMembers(): readonly { readonly groupId: string; readonly userId: string }[] {
    return this.#database.prepare('SELECT group_id AS groupId, user_id AS userId FROM group_member')
      .all() as unknown as readonly { readonly groupId: string; readonly userId: string }[];
  }
}

const isPermission = (text: string) =>
  text.length <= MAX_PERMISSION_LENGTH && /^[a-z][a-z0-9-]*\/[a-z][a-z0-9-]*$/.test(text);

function nameOf(text: string): string {
  const name = text.trim();

  if (name === '' || name.length > MAX_NAME_LENGTH) {
    throw new DirectoryError('invalid');
  }

  return name;
}

// Only its form: whether it is the user's, nobody knows. `''`: none.
function emailOf(text: string): string {
  const email = text.trim();

  if (email !== '' && (email.length > MAX_EMAIL_LENGTH || !/^[^\s@]+@[^\s@]+$/.test(email))) {
    throw new DirectoryError('invalid');
  }

  return email;
}

function descriptionOf(text: string): string {
  if (text.length > MAX_DESCRIPTION_LENGTH) {
    throw new DirectoryError('invalid');
  }

  return text.trim();
}

async function hashOf(password: string): Promise<string> {
  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new DirectoryError('short-password');
  }

  if (password.length > MAX_PASSWORD_LENGTH) {
    throw new DirectoryError('invalid');
  }

  return hashPassword(password);
}
