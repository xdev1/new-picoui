import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { AppUser } from 'app-api';
import { ADMINISTRATORS } from 'configuration/administration/api';

import { hashPassword, verifyPassword } from './passwords.js';
import { openShellDatabase } from './shell-database.js';
import { UserDirectory } from './user-directory.js';

export type { Account };
export { AccountStore, SESSION_SECONDS };

/** A user, with the settings of the shell as it saved them (`null`: none yet). */
type Account = {
  readonly user: AppUser;
  /** `''`: none. Only the shell's: no app gets it. */
  readonly email: string;
  readonly settings: unknown;
  readonly isAdministrator: boolean;
  /** The ids of the apps that are only for groups they are not in. */
  readonly closedApps: readonly string[];
  /** What their groups allow them in the apps, each as `<app>/<permission>`. */
  readonly permissions: readonly string[];
};

type AccountRow = {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly settings: string | null;
  readonly isAdministrator: number;
  /** As JSON. */
  readonly closedApps: string;
  /** As JSON. */
  readonly permissions: string;
};

const SESSION_SECONDS = 30 * 24 * 60 * 60;

const accountColumns = `
  user.id, user.name, user.email, user.settings,
  EXISTS (SELECT 1 FROM group_member WHERE group_id = '${ADMINISTRATORS}' AND user_id = user.id) AS isAdministrator,
  (
    SELECT json_group_array(DISTINCT app_id) FROM app_group WHERE app_id NOT IN (
      SELECT app_id FROM app_group JOIN group_member USING (group_id) WHERE user_id = user.id
    )
  ) AS closedApps,
  (
    SELECT json_group_array(DISTINCT permission) FROM group_permission JOIN group_member USING (group_id)
    WHERE user_id = user.id
  ) AS permissions
`;

/** The users and their sessions, in the shell's own database. */
class AccountStore {
  readonly #database: DatabaseSync;

  /** The users and the groups as the administration has them. */
  readonly directory: UserDirectory;

  constructor(dataFolder: string) {
    this.#database = openShellDatabase(dataFolder);
    this.directory = new UserDirectory(this.#database);
  }

  hasUser(login: string): boolean {
    return this.#database.prepare('SELECT 1 FROM user WHERE login = ?').get(login) !== undefined;
  }

  /** Makes a user; one that is there gets the name and the password, and is signed out everywhere. */
  async saveUser(login: string, name: string, password: string): Promise<void> {
    const hash = await hashPassword(password);

    this.#database.prepare(`
      INSERT INTO user (id, login, name, password) VALUES (?, ?, ?, ?)
      ON CONFLICT (login) DO UPDATE SET name = excluded.name, password = excluded.password
    `).run(randomUUID(), login, name, hash);
    this.#database.prepare('DELETE FROM session WHERE user_id = (SELECT id FROM user WHERE login = ?)').run(login);
  }

  /** Puts a user into the group of the administrators; there without the administration, for the first one. */
  makeAdministrator(login: string): void {
    this.#database.prepare(`
      INSERT OR IGNORE INTO group_member (group_id, user_id) SELECT ?, id FROM user WHERE login = ?
    `).run(ADMINISTRATORS, login);
  }

  /** The user of a login and its password; `'locked'`: both are right, but they may not sign in. */
  async findAccount(login: string, password: string): Promise<Account | 'locked' | undefined> {
    const row = this.#database.prepare(`
      SELECT ${accountColumns}, user.password, user.is_locked AS isLocked FROM user WHERE login = ?
    `).get(login) as (AccountRow & { readonly password: string; readonly isLocked: number }) | undefined;

    // Also without such a user, so the time does not tell.
    const isRight = await verifyPassword(password, row?.password);

    if (row === undefined || !isRight) {
      return undefined;
    }

    return row.isLocked === 1 ? 'locked' : accountOf(row);
  }

  /** Starts a session; its token is only given out, the database has its hash. */
  startSession(userId: string): string {
    const token = randomBytes(32).toString('base64url');

    this.#database.prepare('DELETE FROM session WHERE expires_at <= ?').run(Date.now());
    this.#database.prepare('INSERT INTO session (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
      .run(hashOf(token), userId, Date.now() + SESSION_SECONDS * 1000);
    this.#database.prepare('UPDATE user SET last_sign_in_at = ? WHERE id = ?').run(Date.now(), userId);

    return token;
  }

  findSession(token: string): Account | undefined {
    const row = this.#database.prepare(`
      SELECT ${accountColumns} FROM session JOIN user ON user.id = session.user_id
      WHERE session.token_hash = ? AND session.expires_at > ? AND user.is_locked = 0
    `).get(hashOf(token), Date.now()) as AccountRow | undefined;

    return row === undefined ? undefined : accountOf(row);
  }

  listGroupIds(userId: string): readonly string[] {
    const rows = this.#database.prepare('SELECT group_id AS id FROM group_member WHERE user_id = ?')
      .all(userId) as unknown as readonly { readonly id: string }[];

    return rows.map(({ id }) => id);
  }

  endSession(token: string): void {
    this.#database.prepare('DELETE FROM session WHERE token_hash = ?').run(hashOf(token));
  }

  saveSettings(userId: string, settings: object): void {
    this.#database.prepare('UPDATE user SET settings = ? WHERE id = ?').run(JSON.stringify(settings), userId);
  }

  /** What an app keeps for a user; an empty object at first. */
  findAppSettings(userId: string, appId: string): object {
    const row = this.#database.prepare('SELECT settings FROM app_settings WHERE user_id = ? AND app_id = ?')
      .get(userId, appId) as { readonly settings: string } | undefined;

    return row === undefined ? {} : JSON.parse(row.settings) as object;
  }

  saveAppSettings(userId: string, appId: string, settings: object): void {
    this.#database.prepare(`
      INSERT INTO app_settings (user_id, app_id, settings) VALUES (?, ?, ?)
      ON CONFLICT (user_id, app_id) DO UPDATE SET settings = excluded.settings
    `).run(userId, appId, JSON.stringify(settings));
  }

  close(): void {
    this.#database.close();
  }
}

const hashOf = (token: string) => createHash('sha256').update(token).digest('base64url');

const accountOf = ({ id, name, email, settings, isAdministrator, closedApps, permissions }: AccountRow): Account => ({
  user: { id, name },
  email,
  settings: settings === null ? null : JSON.parse(settings),
  isAdministrator: isAdministrator === 1,
  closedApps: JSON.parse(closedApps) as readonly string[],
  permissions: JSON.parse(permissions) as readonly string[],
});
