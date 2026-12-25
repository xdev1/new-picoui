import { join } from 'node:path';
import type { DatabaseSync } from 'node:sqlite';
import { ADMINISTRATORS } from 'configuration/administration/api';

import { openDatabase } from './databases.js';

export { openShellDatabase };

// Each step once, in this order; the database's `user_version` is the number of those it has. A step that was released
// never changes: a change is a new one.
const migrations: readonly string[] = [
  `
    CREATE TABLE IF NOT EXISTS user (
      id TEXT PRIMARY KEY,
      login TEXT NOT NULL UNIQUE COLLATE NOCASE,
      name TEXT NOT NULL,
      password TEXT NOT NULL,
      settings TEXT
    ) STRICT;

    CREATE TABLE IF NOT EXISTS session (
      token_hash TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;

    CREATE TABLE IF NOT EXISTS app_settings (
      user_id TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
      app_id TEXT NOT NULL,
      settings TEXT NOT NULL,
      PRIMARY KEY (user_id, app_id)
    ) STRICT;
  `,
  `
    ALTER TABLE user ADD COLUMN is_locked INTEGER NOT NULL DEFAULT 0;
    ALTER TABLE user ADD COLUMN last_sign_in_at INTEGER;

    CREATE TABLE user_group (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL UNIQUE COLLATE NOCASE,
      description TEXT NOT NULL
    ) STRICT;

    CREATE TABLE group_member (
      group_id TEXT NOT NULL REFERENCES user_group (id) ON DELETE CASCADE,
      user_id TEXT NOT NULL REFERENCES user (id) ON DELETE CASCADE,
      PRIMARY KEY (group_id, user_id)
    ) STRICT;

    CREATE INDEX group_member_user ON group_member (user_id);

    INSERT INTO user_group (id, name, description)
    VALUES ('${ADMINISTRATORS}', 'Administrators', 'They may open the administration');
  `,
  `
    CREATE TABLE app_group (
      app_id TEXT NOT NULL,
      group_id TEXT NOT NULL REFERENCES user_group (id) ON DELETE CASCADE,
      PRIMARY KEY (app_id, group_id)
    ) STRICT;
  `,
  `
    CREATE TABLE group_permission (
      group_id TEXT NOT NULL REFERENCES user_group (id) ON DELETE CASCADE,
      permission TEXT NOT NULL,
      PRIMARY KEY (group_id, permission)
    ) STRICT;
  `,
  `
    ALTER TABLE user ADD COLUMN email TEXT NOT NULL DEFAULT '';
  `,
];

/** The shell's own database, brought up to date. */
function openShellDatabase(dataFolder: string): DatabaseSync {
  const database = openDatabase(join(dataFolder, 'shell.db'));

  // In one transaction: `save-user` may open it at the same time as the server.
  database.exec('BEGIN IMMEDIATE');

  try {
    const { user_version: version } = database.prepare('PRAGMA user_version').get() as { user_version: number };

    migrations.slice(version).forEach((migration) => database.exec(migration));
    database.exec(`PRAGMA user_version = ${Math.max(version, migrations.length)}`);
    database.exec('COMMIT');
  } catch (error) {
    database.exec('ROLLBACK');
    database.close();
    throw error;
  }

  return database;
}
